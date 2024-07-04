using System;
using System.Threading.Tasks;
using BillingApp.Client.Models;

namespace BillingApp.Client.Services
{
    public interface IAuthenticationService
    {
        public bool IsAuthenticated { get; set; }
        public UserModel CurrentUser { get; set; }
        public JwtToken JwtToken { get; set; }

        Task<bool> SignIn(LoginModel loginModel);
        public Task SignOut();

    }
}
