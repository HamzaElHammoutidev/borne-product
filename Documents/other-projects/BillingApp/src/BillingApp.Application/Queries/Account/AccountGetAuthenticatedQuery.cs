using BillingApp.Domain.Entities;
using MediatR;
using BillingApp.Dto;
using System.Security.Claims;

namespace BillingApp.Application.Commands;

public class AccountGetAuthenticatedQuery : IRequest<string>
{
    public ClaimsPrincipal User { get; set; }
}
