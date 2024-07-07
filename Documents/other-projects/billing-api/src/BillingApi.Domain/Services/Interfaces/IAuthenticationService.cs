using System.Security.Principal;
using System.Threading.Tasks;

namespace BillingApi.Domain.Services.Interfaces;

public interface IAuthenticationService
{
    Task<IPrincipal> Authenticate(string username, string password);
}
