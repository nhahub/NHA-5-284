using BankingApi.Auth;
using BankingApi.Data;
using Microsoft.EntityFrameworkCore;

namespace BankingApi.Accounts;

// System-owned account used as the counterparty for deposits, so deposit
// transactions satisfy the Transactions -> Accounts foreign keys and show up
// in the customer's history as incoming from the bank.
public static class TreasuryAccount
{
    public const string Email = "treasury@system.local";
    public const string AccountNumber = "9999999999";

    public static async Task<Account> GetOrCreateAsync(AppDbContext db)
    {
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == Email);
        var created = false;

        if (user is null)
        {
            user = new User
            {
                Email = Email,
                // Random unguessable password; the account can never be logged into.
                PasswordHash = PasswordHasher.HashPassword(Guid.NewGuid().ToString("N")),
                Role = "System",
                CreatedAt = DateTime.UtcNow
            };
            db.Users.Add(user);
            created = true;
        }

        var account = await db.Accounts.FirstOrDefaultAsync(a => a.AccountNumber == AccountNumber);
        if (account is null)
        {
            account = new Account
            {
                OwnerId = user.Id,
                AccountNumber = AccountNumber,
                Balance = 0m,
                Currency = "EGP",
                CreatedAt = DateTime.UtcNow
            };
            db.Accounts.Add(account);
            created = true;
        }

        if (created)
        {
            await db.SaveChangesAsync();
        }

        return account;
    }
}
