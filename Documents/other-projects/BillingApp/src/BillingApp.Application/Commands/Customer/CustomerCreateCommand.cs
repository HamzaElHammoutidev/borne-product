
using BillingApp.Domain.Entities;
using MediatR;
using BillingApp.Dto;

namespace BillingApp.Application.Commands;

public class CustomerCreateCommand : IRequest<Customer>
{
    public CustomerDto CustomerDto { get; set; }
}
