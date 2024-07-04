
using BillingApp.Domain.Entities;
using MediatR;
using BillingApp.Dto;

namespace BillingApp.Application.Commands;

public class CustomerUpdateCommand : IRequest<Customer>
{
    public CustomerDto CustomerDto { get; set; }
}
