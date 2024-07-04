
using AutoMapper;
using System.Linq;
using BillingApp.Domain.Entities;
using BillingApp.Dto;
using BillingApp.Domain.Repositories.Interfaces;
using MediatR;
using System.Threading;
using System.Threading.Tasks;

namespace BillingApp.Application.Queries;

public class InvoiceGetQueryHandler : IRequestHandler<InvoiceGetQuery, InvoiceDto>
{
    private IReadOnlyInvoiceRepository _invoiceRepository;
    private readonly IMapper _mapper;

    public InvoiceGetQueryHandler(
        IMapper mapper,
        IReadOnlyInvoiceRepository invoiceRepository)
    {
        _mapper = mapper;
        _invoiceRepository = invoiceRepository;
    }

    public async Task<InvoiceDto> Handle(InvoiceGetQuery request, CancellationToken cancellationToken)
    {
        var entity = await _invoiceRepository.QueryHelper()
            .Include(invoice => invoice.Customer)
            .GetOneAsync(invoice => invoice.Id == request.Id);
        return _mapper.Map<InvoiceDto>(entity);
    }
}
