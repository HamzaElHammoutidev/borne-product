
using System;
using BillingApi.Domain.Entities;
using BillingApi.Dto;
using MediatR;

namespace BillingApi.Application.Queries;

public class CustomerGetQuery : IRequest<CustomerDto>
{
    public long? Id { get; set; }
}
