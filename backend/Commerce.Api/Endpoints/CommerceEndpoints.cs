using System.Net.Mail;
using System.Text.Json;
using System.Text.RegularExpressions;
using Commerce.Api.Contracts;
using Commerce.Api.Data;
using Commerce.Api.Models;
using Commerce.Api.Services;
using Microsoft.EntityFrameworkCore;

namespace Commerce.Api.Endpoints;

public static partial class CommerceEndpoints
{
    private const long FreeShippingThresholdInPaise = 250_000;
    private const long StandardShippingInPaise = 9_900;

    public static IEndpointRouteBuilder MapCommerceEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var api = endpoints.MapGroup("/api");

        api.MapGet("/health", () => Results.Ok(new { status = "ok" }));

        api.MapGet("/products", async (
            string? category,
            string? search,
            CommerceDbContext database,
            CancellationToken cancellationToken) =>
        {
            var query = database.Products.AsNoTracking();

            if (!string.IsNullOrWhiteSpace(category))
            {
                var categoryFilter = category.Trim().ToLowerInvariant();
                query = query.Where(product => product.Category.ToLower() == categoryFilter);
            }

            if (!string.IsNullOrWhiteSpace(search))
            {
                var searchTerm = search.Trim();
                query = query.Where(product => product.Name.Contains(searchTerm) || product.Description.Contains(searchTerm));
            }

            var products = await query
                .OrderByDescending(product => product.IsFeatured)
                .ThenByDescending(product => product.CreatedAtUtc)
                .ToListAsync(cancellationToken);

            return Results.Ok(products.Select(ToResponse));
        });

        api.MapGet("/products/{slug}", async (string slug, CommerceDbContext database, CancellationToken cancellationToken) =>
        {
            var product = await database.Products.AsNoTracking()
                .FirstOrDefaultAsync(item => item.Slug == slug, cancellationToken);

            return product is null ? Results.NotFound() : Results.Ok(ToResponse(product));
        });

        api.MapPost("/orders", async (
            CreateOrderRequest request,
            CommerceDbContext database,
            RazorpayService razorpay,
            ILoggerFactory loggerFactory,
            CancellationToken cancellationToken) =>
        {
            if (!razorpay.IsConfigured)
            {
                return Results.Problem(
                    statusCode: StatusCodes.Status503ServiceUnavailable,
                    title: "Razorpay is not configured",
                    detail: "Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET on the API, then restart it to accept payments.");
            }

            var validationErrors = ValidateOrderRequest(request);
            if (validationErrors.Count > 0)
            {
                return Results.ValidationProblem(validationErrors);
            }

            var requestedItems = request.Items
                .GroupBy(item => item.ProductId, StringComparer.Ordinal)
                .Select(group => new CartItemRequest(group.Key, group.Sum(item => item.Quantity)))
                .ToList();

            var productIds = requestedItems.Select(item => item.ProductId).ToArray();
            var products = await database.Products
                .Where(product => productIds.Contains(product.Id))
                .ToDictionaryAsync(product => product.Id, cancellationToken);

            if (products.Count != productIds.Length)
            {
                return Results.Problem(
                    statusCode: StatusCodes.Status400BadRequest,
                    title: "A product is no longer available",
                    detail: "Refresh the shop and remove unavailable items before checking out.");
            }

            foreach (var item in requestedItems)
            {
                var product = products[item.ProductId];
                if (item.Quantity > product.StockQuantity)
                {
                    return Results.Problem(
                        statusCode: StatusCodes.Status409Conflict,
                        title: "There is not enough stock",
                        detail: $"Only {product.StockQuantity} {product.Name} item(s) are currently available.");
                }
            }

            var subtotal = requestedItems.Sum(item => products[item.ProductId].PriceInPaise * item.Quantity);
            var shipping = subtotal >= FreeShippingThresholdInPaise ? 0 : StandardShippingInPaise;
            var orderNumber = CreateOrderNumber();
            var order = new Order
            {
                OrderNumber = orderNumber,
                CustomerName = request.Customer.Name.Trim(),
                CustomerEmail = request.Customer.Email.Trim(),
                CustomerPhone = request.Customer.Phone.Trim(),
                AddressLine1 = request.ShippingAddress.Line1.Trim(),
                AddressLine2 = string.IsNullOrWhiteSpace(request.ShippingAddress.Line2) ? null : request.ShippingAddress.Line2.Trim(),
                City = request.ShippingAddress.City.Trim(),
                State = request.ShippingAddress.State.Trim(),
                PostalCode = request.ShippingAddress.PostalCode.Trim(),
                Country = request.ShippingAddress.Country.Trim(),
                SubtotalInPaise = subtotal,
                ShippingInPaise = shipping,
                TotalInPaise = subtotal + shipping,
                CreatedAtUtc = DateTime.UtcNow,
                Items = requestedItems.Select(item =>
                {
                    var product = products[item.ProductId];
                    return new OrderLine
                    {
                        ProductId = product.Id,
                        ProductName = product.Name,
                        ProductSlug = product.Slug,
                        ImageUrl = product.ImageUrl,
                        UnitPriceInPaise = product.PriceInPaise,
                        Quantity = item.Quantity
                    };
                }).ToList()
            };

            try
            {
                order.RazorpayOrderId = await razorpay.CreateOrderAsync(order.TotalInPaise, orderNumber, cancellationToken);
                database.Orders.Add(order);
                await database.SaveChangesAsync(cancellationToken);

                return Results.Ok(new CreateOrderResponse(
                    order.OrderNumber,
                    order.RazorpayOrderId,
                    order.TotalInPaise,
                    order.SubtotalInPaise,
                    order.ShippingInPaise,
                    order.Currency,
                    razorpay.KeyId));
            }
            catch (RazorpayRequestException)
            {
                loggerFactory.CreateLogger("Commerce.Orders").LogWarning(
                    "Razorpay could not create a payment order for {OrderNumber}.", orderNumber);
                return Results.Problem(
                    statusCode: StatusCodes.Status502BadGateway,
                    title: "Razorpay could not start checkout",
                    detail: "No payment was taken. Please try again in a moment.");
            }
        });

        api.MapPost("/payments/verify", async (
            VerifyPaymentRequest request,
            CommerceDbContext database,
            RazorpayService razorpay,
            CancellationToken cancellationToken) =>
        {
            var order = await database.Orders
                .FirstOrDefaultAsync(item => item.OrderNumber == request.OrderNumber, cancellationToken);

            if (order is null || order.RazorpayOrderId != request.RazorpayOrderId)
            {
                return Results.BadRequest(new { message = "The payment does not match this order." });
            }

            if (!razorpay.VerifyPaymentSignature(request.RazorpayOrderId, request.RazorpayPaymentId, request.RazorpaySignature))
            {
                return Results.BadRequest(new { message = "Razorpay could not verify this payment." });
            }

            if (order.Status == OrderStatuses.Paid)
            {
                return order.PaymentId == request.RazorpayPaymentId
                    ? Results.Ok(new PaymentVerificationResponse(order.OrderNumber, order.Status))
                    : Results.Conflict(new { message = "A different payment is already attached to this order." });
            }

            if (order.Status != OrderStatuses.PendingPayment)
            {
                return Results.Conflict(new { message = "This order is no longer waiting for payment." });
            }

            order.Status = OrderStatuses.Paid;
            order.PaymentId = request.RazorpayPaymentId;
            order.PaidAtUtc = DateTime.UtcNow;
            await database.SaveChangesAsync(cancellationToken);

            return Results.Ok(new PaymentVerificationResponse(order.OrderNumber, order.Status));
        });

        api.MapPost("/payments/razorpay/webhook", async (
            HttpRequest request,
            CommerceDbContext database,
            RazorpayService razorpay,
            CancellationToken cancellationToken) =>
        {
            var signature = request.Headers["X-Razorpay-Signature"].FirstOrDefault();
            using var reader = new StreamReader(request.Body);
            var body = await reader.ReadToEndAsync(cancellationToken);

            if (!razorpay.VerifyWebhookSignature(body, signature ?? string.Empty))
            {
                return Results.Unauthorized();
            }

            try
            {
                using var document = JsonDocument.Parse(body);
                var root = document.RootElement;
                if (!root.TryGetProperty("event", out var eventElement) ||
                    !root.TryGetProperty("payload", out var payload) ||
                    !payload.TryGetProperty("payment", out var payment) ||
                    !payment.TryGetProperty("entity", out var entity) ||
                    !entity.TryGetProperty("order_id", out var orderIdElement))
                {
                    return Results.BadRequest();
                }

                var eventName = eventElement.GetString();
                var razorpayOrderId = orderIdElement.GetString();
                var paymentId = entity.TryGetProperty("id", out var paymentIdElement) ? paymentIdElement.GetString() : null;
                var order = await database.Orders.FirstOrDefaultAsync(
                    item => item.RazorpayOrderId == razorpayOrderId,
                    cancellationToken);

                if (order is null)
                {
                    return Results.Ok(new { received = true });
                }

                if (eventName == "payment.captured" && order.Status != OrderStatuses.Paid)
                {
                    order.Status = OrderStatuses.Paid;
                    order.PaymentId = paymentId;
                    order.PaidAtUtc = DateTime.UtcNow;
                    await database.SaveChangesAsync(cancellationToken);
                }
                else if (eventName == "payment.failed" && order.Status == OrderStatuses.PendingPayment)
                {
                    order.Status = OrderStatuses.PaymentFailed;
                    order.PaymentId = paymentId;
                    await database.SaveChangesAsync(cancellationToken);
                }

                return Results.Ok(new { received = true });
            }
            catch (JsonException)
            {
                return Results.BadRequest();
            }
        });

        api.MapGet("/orders/{orderNumber}", async (
            string orderNumber,
            CommerceDbContext database,
            CancellationToken cancellationToken) =>
        {
            var order = await database.Orders.AsNoTracking()
                .Include(item => item.Items)
                .FirstOrDefaultAsync(item => item.OrderNumber == orderNumber, cancellationToken);

            if (order is null)
            {
                return Results.NotFound();
            }

            var response = new OrderConfirmationResponse(
                order.OrderNumber,
                order.Status,
                order.Currency,
                order.SubtotalInPaise,
                order.ShippingInPaise,
                order.TotalInPaise,
                order.CreatedAtUtc,
                order.PaidAtUtc,
                order.Items.Select(line => new OrderLineResponse(
                    line.ProductId,
                    line.ProductName,
                    line.ProductSlug,
                    line.ImageUrl,
                    line.UnitPriceInPaise,
                    line.Quantity)).ToArray());

            return Results.Ok(response);
        });

        return endpoints;
    }

    private static ProductResponse ToResponse(Product product) => new(
        product.Id,
        product.Slug,
        product.Name,
        product.Description,
        product.Category,
        product.ImageUrl,
        product.Color,
        product.Material,
        product.PriceInPaise,
        product.CompareAtPriceInPaise,
        product.StockQuantity,
        product.IsFeatured,
        product.CreatedAtUtc);

    private static Dictionary<string, string[]> ValidateOrderRequest(CreateOrderRequest request)
    {
        var errors = new Dictionary<string, string[]>();
        if (request.Items is null || request.Items.Count == 0 || request.Items.Count > 30)
        {
            errors["items"] = ["Add between 1 and 30 products to your order."];
        }
        else if (request.Items.Any(item => string.IsNullOrWhiteSpace(item.ProductId) || item.Quantity is < 1 or > 10))
        {
            errors["items"] = ["Each item needs a product ID and a quantity between 1 and 10."];
        }

        if (request.Customer is null || string.IsNullOrWhiteSpace(request.Customer.Name) || request.Customer.Name.Length > 120)
        {
            errors["customer.name"] = ["Enter your name."];
        }

        if (request.Customer is null || !IsValidEmail(request.Customer.Email))
        {
            errors["customer.email"] = ["Enter a valid email address."];
        }

        if (request.Customer is null || !IsValidPhone(request.Customer.Phone))
        {
            errors["customer.phone"] = ["Enter a valid 10-digit Indian mobile number."];
        }

        if (request.ShippingAddress is null ||
            string.IsNullOrWhiteSpace(request.ShippingAddress.Line1) ||
            string.IsNullOrWhiteSpace(request.ShippingAddress.City) ||
            string.IsNullOrWhiteSpace(request.ShippingAddress.State) ||
            !Regex.IsMatch(request.ShippingAddress.PostalCode ?? string.Empty, "^[1-9][0-9]{5}$") ||
            !string.Equals(request.ShippingAddress.Country, "India", StringComparison.OrdinalIgnoreCase))
        {
            errors["shippingAddress"] = ["Enter a complete Indian address with a valid 6-digit PIN code."];
        }

        return errors;
    }

    private static bool IsValidEmail(string? email)
    {
        if (string.IsNullOrWhiteSpace(email) || email.Length > 254)
        {
            return false;
        }

        try
        {
            return new MailAddress(email).Address.Equals(email, StringComparison.OrdinalIgnoreCase);
        }
        catch (FormatException)
        {
            return false;
        }
    }

    private static bool IsValidPhone(string? phone)
    {
        if (string.IsNullOrWhiteSpace(phone))
        {
            return false;
        }

        var normalized = Regex.Replace(phone, @"[\s()-]", string.Empty);
        return IndianPhoneRegex().IsMatch(normalized);
    }

    private static string CreateOrderNumber() => $"RV-{DateTime.UtcNow:yyMMdd}-{Guid.NewGuid().ToString("N")[..24].ToUpperInvariant()}";

    [GeneratedRegex(@"^(\+91)?[6-9]\d{9}$")]
    private static partial Regex IndianPhoneRegex();
}
