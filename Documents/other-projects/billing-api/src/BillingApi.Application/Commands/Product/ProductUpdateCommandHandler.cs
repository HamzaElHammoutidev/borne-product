
using AutoMapper;
using System.Linq;
using BillingApi.Domain.Entities;
using BillingApi.Domain.Repositories.Interfaces;
using MediatR;
using System.Threading;
using System.Threading.Tasks;

namespace BillingApi.Application.Commands;

public class ProductUpdateCommandHandler : IRequestHandler<ProductUpdateCommand, Product>
{
    private IProductRepository _productRepository;
    private readonly IMapper _mapper;

    public ProductUpdateCommandHandler(
        IMapper mapper,
        IProductRepository productRepository)
    {
        _mapper = mapper;
        _productRepository = productRepository;
    }

    public async Task<Product> Handle(ProductUpdateCommand command, CancellationToken cancellationToken)
    {
        Product product = _mapper.Map<Product>(command.ProductDto);
        var entity = await _productRepository.CreateOrUpdateAsync(product);
        await _productRepository.SaveChangesAsync();
        return entity;
    }
}
