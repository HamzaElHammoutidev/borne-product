using System;
using BillingApp.Domain.Entities;
using MediatR;

namespace BillingApp.Application.Commands;

public class CustomerDeleteCommand : IRequest<Unit>
{
    public long? Id { get; set; }
}
