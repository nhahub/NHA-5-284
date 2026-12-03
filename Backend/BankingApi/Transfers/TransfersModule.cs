using BankingApi.Data;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace BankingApi.Transfers;

public static class TransfersModule
{
    public static IEndpointRouteBuilder MapTransfersEndpoints(this IEndpointRouteBuilder endpoints)
    {
        endpoints.MapPost("/transfers", CreateTransfer)
             .RequireAuthorization()
             .WithName("CreateTransfer");

        endpoints.MapGet("/accounts/{id}/transactions", GetAccountTransactions)
             .RequireAuthorization()
             .WithName("GetAccountTransactions");

        endpoints.MapGet("/transactions", GetAllUserTransactions)
             .RequireAuthorization()
             .WithName("GetAllUserTransactions");

        return endpoints;
    }

    private const int MaxGlobalTransactions = 200;

    private static async Task<IResult> GetAllUserTransactions(
        ClaimsPrincipal principal,
        AppDbContext db)
    {
        var userIdStr = principal.FindFirst(ClaimTypes.NameIdentifier)?.Value
            ?? principal.FindFirst(System.IdentityModel.Tokens.Jwt.JwtRegisteredClaimNames.Sub)?.Value;

        if (!Guid.TryParse(userIdStr, out var userId))
        {
            return Results.Unauthorized();
        }

        var accountIds = await db.Accounts
            .Where(a => a.OwnerId == userId)
            .Select(a => a.Id)
            .ToListAsync();

        var transactions = await (
            from t in db.Transactions
            join f in db.Accounts on t.FromAccountId equals f.Id
            join dest in db.Accounts on t.ToAccountId equals dest.Id
            where accountIds.Contains(t.FromAccountId) || accountIds.Contains(t.ToAccountId)
            orderby t.CreatedAt descending
            select new
            {
                id = t.Id,
                fromAccountId = t.FromAccountId,
                fromAccountNumber = f.AccountNumber,
                toAccountId = t.ToAccountId,
                toAccountNumber = dest.AccountNumber,
                amount = t.Amount,
                status = t.Status,
                createdAt = t.CreatedAt
            }).Take(MaxGlobalTransactions).ToListAsync();

        return Results.Ok(transactions);
    }

    private static async Task<IResult> CreateTransfer(
        ClaimsPrincipal principal,
        TransferRequest request,
        TransferService transferService)
    {
        var userIdStr = principal.FindFirst(ClaimTypes.NameIdentifier)?.Value
            ?? principal.FindFirst(System.IdentityModel.Tokens.Jwt.JwtRegisteredClaimNames.Sub)?.Value;

        if (!Guid.TryParse(userIdStr, out var userId))
        {
            return Results.Unauthorized();
        }

        var result = await transferService.ExecuteTransferAsync(userId, request.FromAccountId, request.ToAccountId, request.Amount);

        if (!result.IsSuccess)
        {
            return result.StatusCode switch
            {
                403 => Results.Forbid(),
                422 => Results.UnprocessableEntity(new { error = result.Error }),
                409 => Results.Conflict(new { error = result.Error }),
                _ => Results.BadRequest(new { error = result.Error })
            };
        }

        return Results.Ok(new { transactionId = result.TransactionId });
    }

    private static async Task<IResult> GetAccountTransactions(
        Guid id,
        ClaimsPrincipal principal,
        AppDbContext db)
    {
        var userIdStr = principal.FindFirst(ClaimTypes.NameIdentifier)?.Value
            ?? principal.FindFirst(System.IdentityModel.Tokens.Jwt.JwtRegisteredClaimNames.Sub)?.Value;

        if (!Guid.TryParse(userIdStr, out var userId))
        {
            return Results.Unauthorized();
        }

        var account = await db.Accounts.FindAsync(id);
        if (account == null)
        {
            return Results.NotFound(new { error = "Account not found" });
        }

        if (account.OwnerId != userId)
        {
            return Results.Forbid();
        }

       var transactions = await (
    from t in db.Transactions
    where t.FromAccountId == id || t.ToAccountId == id
    join f in db.Accounts on t.FromAccountId equals f.Id
    join dest in db.Accounts on t.ToAccountId equals dest.Id
    orderby t.CreatedAt descending
    select new
    {
        id = t.Id,
        fromAccountId = t.FromAccountId,
        fromAccountNumber = f.AccountNumber,
        toAccountId = t.ToAccountId,
        toAccountNumber = dest.AccountNumber,
        amount = t.Amount,
        status = t.Status,
        createdAt = t.CreatedAt
    }).ToListAsync();

        return Results.Ok(transactions);
    }
}

public sealed record TransferRequest(Guid FromAccountId, Guid ToAccountId, decimal Amount);
