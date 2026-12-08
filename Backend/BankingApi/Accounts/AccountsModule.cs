using BankingApi.Auth;
using BankingApi.Data;
using BankingApi.Transfers;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace BankingApi.Accounts;

public static class AccountsModule
{
    public static IEndpointRouteBuilder MapAccountsEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup("/accounts").RequireAuthorization();

        group.MapPost("/", CreateAccount)
             .WithName("CreateAccount");

        group.MapGet("/", GetUserAccounts)
             .WithName("GetUserAccounts");

        group.MapGet("/lookup", LookupAccount)
     .WithName("LookupAccount");

        group.MapPost("/{id}/deposit", DepositToAccount)
             .WithName("DepositToAccount");

        return endpoints;
    }

    private const decimal MaxDepositAmount = 1_000_000_000_000m;

    private static async Task<IResult> DepositToAccount(
        Guid id,
        DepositRequest request,
        ClaimsPrincipal principal,
        AppDbContext db)
    {
        var userIdStr = principal.FindFirst(ClaimTypes.NameIdentifier)?.Value
            ?? principal.FindFirst(System.IdentityModel.Tokens.Jwt.JwtRegisteredClaimNames.Sub)?.Value;

        if (!Guid.TryParse(userIdStr, out var ownerId))
        {
            return Results.Unauthorized();
        }

        if (request.Amount <= 0m || request.Amount > MaxDepositAmount)
        {
            return Results.BadRequest(new { error = "Amount must be greater than zero" });
        }

        var account = await db.Accounts.FindAsync(id);
        if (account is null)
        {
            return Results.NotFound(new { error = "Account not found" });
        }

        if (account.OwnerId != ownerId)
        {
            return Results.Forbid();
        }

        var treasury = await TreasuryAccount.GetOrCreateAsync(db);

        var transactionId = Guid.NewGuid();
        await using var dbTransaction = await db.Database.BeginTransactionAsync();

        // Atomic increment avoids lost updates under concurrent deposits.
        await db.Database.ExecuteSqlInterpolatedAsync(
            $"UPDATE \"Accounts\" SET \"Balance\" = \"Balance\" + {request.Amount} WHERE \"Id\" = {id}");

        db.Transactions.Add(new Transaction
        {
            Id = transactionId,
            FromAccountId = treasury.Id,
            ToAccountId = id,
            Amount = request.Amount,
            Status = "Completed",
            CreatedAt = DateTime.UtcNow
        });
        await db.SaveChangesAsync();
        await dbTransaction.CommitAsync();

        var balance = await db.Accounts
            .Where(a => a.Id == id)
            .Select(a => a.Balance)
            .FirstAsync();

        return Results.Ok(new { transactionId, balance });
    }

    private static async Task<IResult> CreateAccount(ClaimsPrincipal principal, AppDbContext db)
    {
        var userIdStr = principal.FindFirst(ClaimTypes.NameIdentifier)?.Value
            ?? principal.FindFirst(System.IdentityModel.Tokens.Jwt.JwtRegisteredClaimNames.Sub)?.Value;

        if (!Guid.TryParse(userIdStr, out var ownerId))
        {
            return Results.Unauthorized();
        }

        var accountNumber = await AccountNumberGenerator.GenerateUniqueAsync(db);

        var account = new Account
        {
            Id = Guid.NewGuid(),
            OwnerId = ownerId,
            AccountNumber = accountNumber,
            Balance = 0m,
            Currency = "EGP",
            CreatedAt = DateTime.UtcNow
        };

        db.Accounts.Add(account);
        await db.SaveChangesAsync();

        return Results.Created($"/accounts/{account.Id}", new
        {
            accountId = account.Id,
            accountNumber = account.AccountNumber
        });
    }

    private static async Task<IResult> GetUserAccounts(ClaimsPrincipal principal, AppDbContext db)
    {
        var userIdStr = principal.FindFirst(ClaimTypes.NameIdentifier)?.Value
            ?? principal.FindFirst(System.IdentityModel.Tokens.Jwt.JwtRegisteredClaimNames.Sub)?.Value;

        if (!Guid.TryParse(userIdStr, out var ownerId))
        {
            return Results.Unauthorized();
        }

        var accounts = await db.Accounts
            .Where(a => a.OwnerId == ownerId)
            .Select(a => new
            {
                accountId = a.Id,
                accountNumber = a.AccountNumber,
                balance = a.Balance,
                currency = a.Currency,
                createdAt = a.CreatedAt
            })
            .ToListAsync();

        return Results.Ok(accounts);
    }
    private static async Task<IResult> LookupAccount(string accountNumber, AppDbContext db)
{
    if (string.IsNullOrWhiteSpace(accountNumber))
    {
        return Results.BadRequest(new { error = "Account number is required" });
    }

    var account = await db.Accounts
        .Where(a => a.AccountNumber == accountNumber.Trim())
        .Select(a => new { accountId = a.Id, accountNumber = a.AccountNumber })
        .FirstOrDefaultAsync();

    return account is null
        ? Results.NotFound(new { error = "Account not found" })
        : Results.Ok(account);
}

public sealed record DepositRequest(decimal Amount);
}
