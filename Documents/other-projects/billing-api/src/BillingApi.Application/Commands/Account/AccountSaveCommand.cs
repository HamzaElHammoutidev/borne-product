using MediatR;
using BillingApi.Dto;
using System.Security.Claims;

namespace BillingApi.Application.Commands;

public class AccountSaveCommand : IRequest<Unit>
{
    public ClaimsPrincipal User { get; set; }
    public UserDto UserDto { get; set; }
}
