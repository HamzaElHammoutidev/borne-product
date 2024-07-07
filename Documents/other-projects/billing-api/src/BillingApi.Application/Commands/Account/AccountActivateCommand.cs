using BillingApi.Domain.Entities;
using MediatR;

namespace BillingApi.Application.Commands;

public class AccountActivateCommand : IRequest<User>
{
    public string Key { get; set; }
}
