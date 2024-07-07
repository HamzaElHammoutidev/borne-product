using MediatR;
using BillingApi.Dto.Authentication;
using System.Security.Principal;

namespace BillingApi.Application.Commands;

public class UserJwtAuthorizeCommand : IRequest<IPrincipal>
{
    public LoginDto LoginDto { get; set; }
}
