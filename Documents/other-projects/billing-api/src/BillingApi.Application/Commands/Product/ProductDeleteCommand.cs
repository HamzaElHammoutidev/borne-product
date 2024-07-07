using System;
using BillingApi.Domain.Entities;
using MediatR;

namespace BillingApi.Application.Commands;

public class ProductDeleteCommand : IRequest<Unit>
{
    public long? Id { get; set; }
}
