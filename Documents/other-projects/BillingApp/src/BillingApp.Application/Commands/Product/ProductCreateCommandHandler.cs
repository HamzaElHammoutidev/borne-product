
using AutoMapper;
using System.Linq;
using BillingApp.Domain.Entities;
using BillingApp.Domain.Repositories.Interfaces;
using MediatR;
using System.Threading;
using System.Threading.Tasks;

namespace BillingApp.Application.Commands;

public class ProductCreateCommandHandler : IRequestHandler<ProductCreateCommand, Product>
{
    private IProductRepository _productRepository;
    private readonly IMapper _mapper;

    public ProductCreateCommandHandler(
        IMapper mapper,
        IProductRepository productRepository)
    {
        _mapper = mapper;
        _productRepository = productRepository;
    }

    public async Task<Product> Handle(ProductCreateCommand command, CancellationToken cancellationToken)
    {
        Product product = _mapper.Map<Product>(command.ProductDto);
        var entity = await _productRepository.CreateOrUpdateAsync(product);
        await _productRepository.SaveChangesAsync();
        return entity;
    }
}
