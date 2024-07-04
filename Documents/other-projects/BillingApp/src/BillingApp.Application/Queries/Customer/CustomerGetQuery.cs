
using System;
using BillingApp.Domain.Entities;
using BillingApp.Dto;
using MediatR;

namespace BillingApp.Application.Queries;

public class CustomerGetQuery : IRequest<CustomerDto>
{
    public long? Id { get; set; }
}
