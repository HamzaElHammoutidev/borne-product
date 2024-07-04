using System;
using BillingApp.Domain.Entities;
using MediatR;

namespace BillingApp.Application.Commands;

public class ProductDeleteCommand : IRequest<Unit>
{
    public long? Id { get; set; }
}
