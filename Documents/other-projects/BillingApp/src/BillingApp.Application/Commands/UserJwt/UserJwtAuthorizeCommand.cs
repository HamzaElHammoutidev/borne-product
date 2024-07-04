using MediatR;
using BillingApp.Dto.Authentication;
using System.Security.Principal;

namespace BillingApp.Application.Commands;

public class UserJwtAuthorizeCommand : IRequest<IPrincipal>
{
    public LoginDto LoginDto { get; set; }
}
