using System.Threading.Tasks;
using BillingApp.Domain.Entities;

namespace BillingApp.Domain.Services.Interfaces;

public interface IMailService
{
    Task SendPasswordResetMail(User user);
    Task SendActivationEmail(User user);
    Task SendCreationEmail(User user);
}
