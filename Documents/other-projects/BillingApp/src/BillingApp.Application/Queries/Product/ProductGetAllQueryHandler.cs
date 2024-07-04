
using AutoMapper;
using System.Linq;
using BillingApp.Domain.Entities;
using BillingApp.Dto;
using BillingApp.Domain.Repositories.Interfaces;
using MediatR;
using System.Threading;
using System.Threading.Tasks;
using JHipsterNet.Core.Pagination;

namespace BillingApp.Application.Queries;

public class ProductGetAllQueryHandler : IRequestHandler<ProductGetAllQuery, Page<ProductDto>>
{
    private IReadOnlyProductRepository _productRepository;
    private readonly IMapper _mapper;

    public ProductGetAllQueryHandler(
        IMapper mapper,
        IReadOnlyProductRepository productRepository)
    {
        _mapper = mapper;
        _productRepository = productRepository;
    }

    public async Task<Page<ProductDto>> Handle(ProductGetAllQuery request, CancellationToken cancellationToken)
    {
        var page = await _productRepository.QueryHelper()
            .Include(product => product.Invoice)
            .GetPageAsync(request.Page);
        return new Page<ProductDto>(page.Content.Select(entity => _mapper.Map<ProductDto>(entity)).ToList(), request.Page, page.TotalElements);
    }
}
