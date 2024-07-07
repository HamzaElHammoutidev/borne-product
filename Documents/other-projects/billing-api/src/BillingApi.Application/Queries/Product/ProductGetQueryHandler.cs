
using AutoMapper;
using System.Linq;
using BillingApi.Domain.Entities;
using BillingApi.Dto;
using BillingApi.Domain.Repositories.Interfaces;
using MediatR;
using System.Threading;
using System.Threading.Tasks;

namespace BillingApi.Application.Queries;

public class ProductGetQueryHandler : IRequestHandler<ProductGetQuery, ProductDto>
{
    private IReadOnlyProductRepository _productRepository;
    private readonly IMapper _mapper;

    public ProductGetQueryHandler(
        IMapper mapper,
        IReadOnlyProductRepository productRepository)
    {
        _mapper = mapper;
        _productRepository = productRepository;
    }

    public async Task<ProductDto> Handle(ProductGetQuery request, CancellationToken cancellationToken)
    {
        var entity = await _productRepository.QueryHelper()
            .Include(product => product.Invoice)
            .GetOneAsync(product => product.Id == request.Id);
        return _mapper.Map<ProductDto>(entity);
    }
}
