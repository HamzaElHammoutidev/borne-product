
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

public class PaymentGetAllQueryHandler : IRequestHandler<PaymentGetAllQuery, Page<PaymentDto>>
{
    private IReadOnlyPaymentRepository _paymentRepository;
    private readonly IMapper _mapper;

    public PaymentGetAllQueryHandler(
        IMapper mapper,
        IReadOnlyPaymentRepository paymentRepository)
    {
        _mapper = mapper;
        _paymentRepository = paymentRepository;
    }

    public async Task<Page<PaymentDto>> Handle(PaymentGetAllQuery request, CancellationToken cancellationToken)
    {
        var page = await _paymentRepository.QueryHelper()
            .Include(payment => payment.Invoice)
            .GetPageAsync(request.Page);
        return new Page<PaymentDto>(page.Content.Select(entity => _mapper.Map<PaymentDto>(entity)).ToList(), request.Page, page.TotalElements);
    }
}
