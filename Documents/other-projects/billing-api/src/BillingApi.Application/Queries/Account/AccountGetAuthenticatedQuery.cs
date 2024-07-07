using BillingApi.Domain.Entities;
using MediatR;
using BillingApi.Dto;
using System.Security.Claims;

namespace BillingApi.Application.Commands;

public class AccountGetAuthenticatedQuery : IRequest<string>
{
    public ClaimsPrincipal User { get; set; }
}
