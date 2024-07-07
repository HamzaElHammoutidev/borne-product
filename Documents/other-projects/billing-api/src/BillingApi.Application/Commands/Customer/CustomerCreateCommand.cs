
using BillingApi.Domain.Entities;
using MediatR;
using BillingApi.Dto;

namespace BillingApi.Application.Commands;

public class CustomerCreateCommand : IRequest<Customer>
{
    public CustomerDto CustomerDto { get; set; }
}
