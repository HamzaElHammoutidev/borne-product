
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

public class InvoiceGetAllQueryHandler : IRequestHandler<InvoiceGetAllQuery, Page<InvoiceDto>>
{
    private IReadOnlyInvoiceRepository _invoiceRepository;
    private readonly IMapper _mapper;

    public InvoiceGetAllQueryHandler(
        IMapper mapper,
        IReadOnlyInvoiceRepository invoiceRepository)
    {
        _mapper = mapper;
        _invoiceRepository = invoiceRepository;
    }

    public async Task<Page<InvoiceDto>> Handle(InvoiceGetAllQuery request, CancellationToken cancellationToken)
    {
        var page = await _invoiceRepository.QueryHelper()
            .Include(invoice => invoice.Customer)
            .GetPageAsync(request.Page);
        return new Page<InvoiceDto>(page.Content.Select(entity => _mapper.Map<InvoiceDto>(entity)).ToList(), request.Page, page.TotalElements);
    }
}
