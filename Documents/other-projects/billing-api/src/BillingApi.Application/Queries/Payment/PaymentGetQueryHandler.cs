
using AutoMapper;
using System.Linq;
using BillingApi.Domain.Entities;
using BillingApi.Dto;
using BillingApi.Domain.Repositories.Interfaces;
using MediatR;
using System.Threading;
using System.Threading.Tasks;

namespace BillingApi.Application.Queries;

public class PaymentGetQueryHandler : IRequestHandler<PaymentGetQuery, PaymentDto>
{
    private IReadOnlyPaymentRepository _paymentRepository;
    private readonly IMapper _mapper;

    public PaymentGetQueryHandler(
        IMapper mapper,
        IReadOnlyPaymentRepository paymentRepository)
    {
        _mapper = mapper;
        _paymentRepository = paymentRepository;
    }

    public async Task<PaymentDto> Handle(PaymentGetQuery request, CancellationToken cancellationToken)
    {
        var entity = await _paymentRepository.QueryHelper()
            .Include(payment => payment.Invoice)
            .GetOneAsync(payment => payment.Id == request.Id);
        return _mapper.Map<PaymentDto>(entity);
    }
}
