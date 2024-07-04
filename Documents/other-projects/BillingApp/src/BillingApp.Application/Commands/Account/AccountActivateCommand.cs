using BillingApp.Domain.Entities;
using MediatR;

namespace BillingApp.Application.Commands;

public class AccountActivateCommand : IRequest<User>
{
    public string Key { get; set; }
}
