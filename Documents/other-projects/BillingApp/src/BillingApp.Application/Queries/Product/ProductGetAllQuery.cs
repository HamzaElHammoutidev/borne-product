
using BillingApp.Domain.Entities;
using BillingApp.Dto;
using JHipsterNet.Core.Pagination;
using MediatR;

namespace BillingApp.Application.Queries;

public class ProductGetAllQuery : IRequest<Page<ProductDto>>
{
    public IPageable Page { get; set; }
}
