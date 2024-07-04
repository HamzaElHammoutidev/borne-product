using MediatR;
using BillingApp.Dto;
using System.Security.Claims;

namespace BillingApp.Application.Commands;

public class AccountSaveCommand : IRequest<Unit>
{
    public ClaimsPrincipal User { get; set; }
    public UserDto UserDto { get; set; }
}
