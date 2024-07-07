
using BillingApi.Domain.Entities;
using MediatR;
using BillingApi.Dto;

namespace BillingApi.Application.Commands;

public class CustomerUpdateCommand : IRequest<Customer>
{
    public CustomerDto CustomerDto { get; set; }
}
