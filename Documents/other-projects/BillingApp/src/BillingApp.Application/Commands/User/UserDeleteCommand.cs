using BillingApp.Domain.Entities;
using MediatR;

namespace BillingApp.Application.Commands;

public class UserDeleteCommand : IRequest<Unit>
{
    public string Login { get; set; }
}
