
using BillingApp.Domain.Entities;
using MediatR;
using BillingApp.Dto;

namespace BillingApp.Application.Commands;

public class ProductCreateCommand : IRequest<Product>
{
    public ProductDto ProductDto { get; set; }
}
