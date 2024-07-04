
using MediatR;
using System;
using System.Threading;
using System.Collections.Generic;
using System.Threading.Tasks;
using JHipsterNet.Core.Pagination;
using BillingApp.Domain.Entities;
using BillingApp.Crosscutting.Enums;
using BillingApp.Crosscutting.Exceptions;
using BillingApp.Dto;
using BillingApp.Web.Extensions;
using BillingApp.Web.Rest.Utilities;
using BillingApp.Application.Queries;
using BillingApp.Application.Commands;
using BillingApp.Infrastructure.Web.Rest.Utilities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;
using Microsoft.EntityFrameworkCore;

namespace BillingApp.Controllers
{
    [Authorize]
    [Route("api/payments")]
    [ApiController]
    public class PaymentsController : ControllerBase
    {
        private const string EntityName = "payment";
        private readonly ILogger<PaymentsController> _log;
        private readonly IMediator _mediator;

        public PaymentsController(ILogger<PaymentsController> log, IMediator mediator)
        {
            _log = log;
            _mediator = mediator;
        }

        [HttpPost]
        public async Task<ActionResult<PaymentDto>> CreatePayment([FromBody] PaymentDto paymentDto)
        {
            _log.LogDebug($"REST request to save Payment : {paymentDto}");
            if (paymentDto.Id != 0 && paymentDto.Id != null)
                throw new BadRequestAlertException("A new payment cannot already have an ID", EntityName, "idexists");
            var payment = await _mediator.Send(new PaymentCreateCommand { PaymentDto = paymentDto });
            return CreatedAtAction(nameof(GetPayment), new { id = payment.Id }, payment)
                .WithHeaders(HeaderUtil.CreateEntityCreationAlert(EntityName, payment.Id.ToString()));
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdatePayment(long? id, [FromBody] PaymentDto paymentDto)
        {
            _log.LogDebug($"REST request to update Payment : {paymentDto}");
            if (paymentDto.Id == 0) throw new BadRequestAlertException("Invalid Id", EntityName, "idnull");
            if (id != paymentDto.Id) throw new BadRequestAlertException("Invalid Id", EntityName, "idinvalid");
            var payment = await _mediator.Send(new PaymentUpdateCommand { PaymentDto = paymentDto });
            return Ok(payment)
                .WithHeaders(HeaderUtil.CreateEntityUpdateAlert(EntityName, payment.Id.ToString()));
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<PaymentDto>>> GetAllPayments(IPageable pageable)
        {
            _log.LogDebug("REST request to get a page of Payments");
            var result = await _mediator.Send(new PaymentGetAllQuery { Page = pageable });
            return Ok(((IPage<PaymentDto>)result).Content).WithHeaders(result.GeneratePaginationHttpHeaders());
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetPayment([FromRoute] long? id)
        {
            _log.LogDebug($"REST request to get Payment : {id}");
            var result = await _mediator.Send(new PaymentGetQuery { Id = id });
            return ActionResultUtil.WrapOrNotFound(result);
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeletePayment([FromRoute] long? id)
        {
            _log.LogDebug($"REST request to delete Payment : {id}");
            await _mediator.Send(new PaymentDeleteCommand { Id = id });
            return NoContent().WithHeaders(HeaderUtil.CreateEntityDeletionAlert(EntityName, id.ToString()));
        }
    }
}
