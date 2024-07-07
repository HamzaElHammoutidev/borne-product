
using MediatR;
using System;
using System.Threading;
using System.Collections.Generic;
using System.Threading.Tasks;
using JHipsterNet.Core.Pagination;
using BillingApi.Domain.Entities;
using BillingApi.Crosscutting.Enums;
using BillingApi.Crosscutting.Exceptions;
using BillingApi.Dto;
using BillingApi.Web.Extensions;
using BillingApi.Web.Rest.Utilities;
using BillingApi.Application.Queries;
using BillingApi.Application.Commands;
using BillingApi.Infrastructure.Web.Rest.Utilities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;
using Microsoft.EntityFrameworkCore;

namespace BillingApi.Controllers
{
    [Authorize]
    [Route("api/invoices")]
    [ApiController]
    public class InvoicesController : ControllerBase
    {
        private const string EntityName = "invoice";
        private readonly ILogger<InvoicesController> _log;
        private readonly IMediator _mediator;

        public InvoicesController(ILogger<InvoicesController> log, IMediator mediator)
        {
            _log = log;
            _mediator = mediator;
        }

        [HttpPost]
        public async Task<ActionResult<InvoiceDto>> CreateInvoice([FromBody] InvoiceDto invoiceDto)
        {
            _log.LogDebug($"REST request to save Invoice : {invoiceDto}");
            if (invoiceDto.Id != 0 && invoiceDto.Id != null)
                throw new BadRequestAlertException("A new invoice cannot already have an ID", EntityName, "idexists");
            var invoice = await _mediator.Send(new InvoiceCreateCommand { InvoiceDto = invoiceDto });
            return CreatedAtAction(nameof(GetInvoice), new { id = invoice.Id }, invoice)
                .WithHeaders(HeaderUtil.CreateEntityCreationAlert(EntityName, invoice.Id.ToString()));
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateInvoice(long? id, [FromBody] InvoiceDto invoiceDto)
        {
            _log.LogDebug($"REST request to update Invoice : {invoiceDto}");
            if (invoiceDto.Id == 0) throw new BadRequestAlertException("Invalid Id", EntityName, "idnull");
            if (id != invoiceDto.Id) throw new BadRequestAlertException("Invalid Id", EntityName, "idinvalid");
            var invoice = await _mediator.Send(new InvoiceUpdateCommand { InvoiceDto = invoiceDto });
            return Ok(invoice)
                .WithHeaders(HeaderUtil.CreateEntityUpdateAlert(EntityName, invoice.Id.ToString()));
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<InvoiceDto>>> GetAllInvoices(IPageable pageable)
        {
            _log.LogDebug("REST request to get a page of Invoices");
            var result = await _mediator.Send(new InvoiceGetAllQuery { Page = pageable });
            return Ok(((IPage<InvoiceDto>)result).Content).WithHeaders(result.GeneratePaginationHttpHeaders());
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetInvoice([FromRoute] long? id)
        {
            _log.LogDebug($"REST request to get Invoice : {id}");
            var result = await _mediator.Send(new InvoiceGetQuery { Id = id });
            return ActionResultUtil.WrapOrNotFound(result);
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteInvoice([FromRoute] long? id)
        {
            _log.LogDebug($"REST request to delete Invoice : {id}");
            await _mediator.Send(new InvoiceDeleteCommand { Id = id });
            return NoContent().WithHeaders(HeaderUtil.CreateEntityDeletionAlert(EntityName, id.ToString()));
        }
    }
}
