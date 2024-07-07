using BillingApi.Domain.Entities;
using MediatR;

namespace BillingApi.Application.Commands;

public class UserDeleteCommand : IRequest<Unit>
{
    public string Login { get; set; }
}
