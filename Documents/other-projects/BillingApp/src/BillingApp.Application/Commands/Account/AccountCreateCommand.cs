using BillingApp.Domain.Entities;
using MediatR;
using BillingApp.Dto;

namespace BillingApp.Application.Commands;

public class AccountCreateCommand : IRequest<User>
{
    public ManagedUserDto ManagedUserDto { get; set; }
}
