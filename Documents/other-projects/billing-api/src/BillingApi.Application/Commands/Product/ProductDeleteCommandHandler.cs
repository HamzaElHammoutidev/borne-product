
using BillingApi.Domain.Entities;
using BillingApi.Domain.Repositories.Interfaces;
using MediatR;
using System.Threading;
using System.Threading.Tasks;

namespace BillingApi.Application.Commands;

public class ProductDeleteCommandHandler : IRequestHandler<ProductDeleteCommand, Unit>
{
    private IProductRepository _productRepository;

    public ProductDeleteCommandHandler(
        IProductRepository productRepository)
    {
        _productRepository = productRepository;
    }

    public async Task<Unit> Handle(ProductDeleteCommand command, CancellationToken cancellationToken)
    {
        await _productRepository.DeleteByIdAsync(command.Id);
        await _productRepository.SaveChangesAsync();
        return Unit.Value;
    }
}
