
using BillingApi.Domain.Entities;
using MediatR;
using BillingApi.Dto;

namespace BillingApi.Application.Commands;

public class ProductUpdateCommand : IRequest<Product>
{
    public ProductDto ProductDto { get; set; }
}
