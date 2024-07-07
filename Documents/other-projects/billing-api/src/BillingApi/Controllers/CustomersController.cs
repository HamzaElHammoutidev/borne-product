
using MediatR;
using System;
using System.Threading;
using System.Collections.Generic;
using System.Threading.Tasks;
using JHipsterNet.Core.Pagination;
using BillingApi.Domain.Entities;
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
    [Route("api/customers")]
    [ApiController]
    public class CustomersController : ControllerBase
    {
        private const string EntityName = "customer";
        private readonly ILogger<CustomersController> _log;
        private readonly IMediator _mediator;

        public CustomersController(ILogger<CustomersController> log, IMediator mediator)
        {
            _log = log;
            _mediator = mediator;
        }

        [HttpPost]
        public async Task<ActionResult<CustomerDto>> CreateCustomer([FromBody] CustomerDto customerDto)
        {
            _log.LogDebug($"REST request to save Customer : {customerDto}");
            if (customerDto.Id != 0 && customerDto.Id != null)
                throw new BadRequestAlertException("A new customer cannot already have an ID", EntityName, "idexists");
            var customer = await _mediator.Send(new CustomerCreateCommand { CustomerDto = customerDto });
            return CreatedAtAction(nameof(GetCustomer), new { id = customer.Id }, customer)
                .WithHeaders(HeaderUtil.CreateEntityCreationAlert(EntityName, customer.Id.ToString()));
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateCustomer(long? id, [FromBody] CustomerDto customerDto)
        {
            _log.LogDebug($"REST request to update Customer : {customerDto}");
            if (customerDto.Id == 0) throw new BadRequestAlertException("Invalid Id", EntityName, "idnull");
            if (id != customerDto.Id) throw new BadRequestAlertException("Invalid Id", EntityName, "idinvalid");
            var customer = await _mediator.Send(new CustomerUpdateCommand { CustomerDto = customerDto });
            return Ok(customer)
                .WithHeaders(HeaderUtil.CreateEntityUpdateAlert(EntityName, customer.Id.ToString()));
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<CustomerDto>>> GetAllCustomers(IPageable pageable)
        {
            _log.LogDebug("REST request to get a page of Customers");
            var result = await _mediator.Send(new CustomerGetAllQuery { Page = pageable });
            return Ok(((IPage<CustomerDto>)result).Content).WithHeaders(result.GeneratePaginationHttpHeaders());
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetCustomer([FromRoute] long? id)
        {
            _log.LogDebug($"REST request to get Customer : {id}");
            var result = await _mediator.Send(new CustomerGetQuery { Id = id });
            return ActionResultUtil.WrapOrNotFound(result);
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteCustomer([FromRoute] long? id)
        {
            _log.LogDebug($"REST request to delete Customer : {id}");
            await _mediator.Send(new CustomerDeleteCommand { Id = id });
            return NoContent().WithHeaders(HeaderUtil.CreateEntityDeletionAlert(EntityName, id.ToString()));
        }
    }
}
