using System.Threading.Tasks;
using BillingApi.Domain.Entities;

namespace BillingApi.Domain.Services.Interfaces;

public interface IMailService
{
    Task SendPasswordResetMail(User user);
    Task SendActivationEmail(User user);
    Task SendCreationEmail(User user);
}
