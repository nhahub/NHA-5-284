using BankingApi.Accounts;
using BankingApi.Auth;
using BankingApi.Data;
using BankingApi.Transfers;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace BankingApi.Demo;

public static class DemoModule
{
    private const int TargetTransactions = 24;
    private const int HistoryDays = 30;

    public static IEndpointRouteBuilder MapDemoEndpoints(this IEndpointRouteBuilder endpoints)
    {
        endpoints.MapPost("/demo/seed", SeedDemo)
                 .RequireAuthorization()
                 .WithName("SeedDemo");

        return endpoints;
    }

    private static Guid? GetUserId(ClaimsPrincipal principal)
    {
        var userIdStr = principal.FindFirst(ClaimTypes.NameIdentifier)?.Value
            ?? principal.FindFirst(System.IdentityModel.Tokens.Jwt.JwtRegisteredClaimNames.Sub)?.Value;
        return Guid.TryParse(userIdStr, out var id) ? id : null;
    }

    private static async Task<IResult> SeedDemo(ClaimsPrincipal principal, AppDbContext db)
    {
        var userId = GetUserId(principal);
        if (userId is null)
        {
            return Results.Unauthorized();
        }

        var accounts = await db.Accounts
            .Where(a => a.OwnerId == userId.Value)
            .ToListAsync();

        var accountIds = accounts.Select(a => a.Id).ToList();
        var existingCount = await db.Transactions
            .CountAsync(t => accountIds.Contains(t.FromAccountId) || accountIds.Contains(t.ToAccountId));

        if (existingCount > 0)
        {
            return Results.Conflict(new { error = "Demo data already loaded" });
        }

        var accountsCreated = 0;
        while (accounts.Count < 2)
        {
            var accountNumber = await AccountNumberGenerator.GenerateUniqueAsync(db);
            var account = new Account
            {
                OwnerId = userId.Value,
                AccountNumber = accountNumber,
                Balance = 0m,
                Currency = "EGP",
                CreatedAt = DateTime.UtcNow
            };
            db.Accounts.Add(account);
            accounts.Add(account);
            accountsCreated++;
        }

        var treasury = await TreasuryAccount.GetOrCreateAsync(db);
        var rng = new Random();
        var balances = accounts.ToDictionary(a => a.Id, a => a.Balance);
        var transactions = new List<Transaction>();

        // Backdated timestamps spread over the last HistoryDays days.
        DateTime RandomPastTime()
        {
            var daysAgo = rng.Next(1, HistoryDays + 1);
            var hoursAgo = rng.Next(0, 24);
            return DateTime.UtcNow.AddDays(-daysAgo).AddHours(-hoursAgo);
        }

        decimal RandomAmount()
        {
            return Math.Round((decimal)rng.Next(1000, 500000) / 100m, 2);
        }

        // Phase 1: deposits from treasury to fund the accounts.
        foreach (var account in accounts)
        {
            var depositCount = rng.Next(2, 5);
            for (var i = 0; i < depositCount; i++)
            {
                var amount = RandomAmount();
                transactions.Add(new Transaction
                {
                    FromAccountId = treasury.Id,
                    ToAccountId = account.Id,
                    Amount = amount,
                    Status = "Completed",
                    CreatedAt = RandomPastTime()
                });
                balances[account.Id] += amount;
            }
        }

        // Phase 2: transfers between the user's own accounts. Retries on
        // self-picks / empty balances so we land close to TargetTransactions.
        var ownIds = accounts.Select(a => a.Id).ToList();
        var attempts = 0;
        while (transactions.Count < TargetTransactions && attempts < TargetTransactions * 10)
        {
            attempts++;
            var from = ownIds[rng.Next(ownIds.Count)];
            var to = ownIds[rng.Next(ownIds.Count)];
            if (from == to || balances[from] <= 0m)
            {
                continue;
            }

            var amount = Math.Min(RandomAmount(), Math.Round(balances[from] * 0.5m, 2));
            if (amount <= 0m)
            {
                continue;
            }

            transactions.Add(new Transaction
            {
                FromAccountId = from,
                ToAccountId = to,
                Amount = amount,
                Status = "Completed",
                CreatedAt = RandomPastTime()
            });
            balances[from] -= amount;
            balances[to] += amount;
        }

        db.Transactions.AddRange(transactions);
        foreach (var account in accounts)
        {
            account.Balance = balances[account.Id];
        }

        await db.SaveChangesAsync();

        return Results.Ok(new
        {
            accountsCreated,
            transactionsCreated = transactions.Count
        });
    }
}
