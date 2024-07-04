
using BillingApp.Domain.Entities;
using MediatR;
using BillingApp.Dto;

namespace BillingApp.Application.Commands;

public class ProductUpdateCommand : IRequest<Product>
{
    public ProductDto ProductDto { get; set; }
}
