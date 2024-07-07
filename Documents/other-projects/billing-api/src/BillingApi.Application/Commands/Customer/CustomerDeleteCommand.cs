using System;
using BillingApi.Domain.Entities;
using MediatR;

namespace BillingApi.Application.Commands;

public class CustomerDeleteCommand : IRequest<Unit>
{
    public long? Id { get; set; }
}
