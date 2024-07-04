
using MediatR;
using System;
using System.Threading;
using System.Collections.Generic;
using System.Threading.Tasks;
using JHipsterNet.Core.Pagination;
using BillingApp.Domain.Entities;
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
    [Route("api/products")]
    [ApiController]
    public class ProductsController : ControllerBase
    {
        private const string EntityName = "product";
        private readonly ILogger<ProductsController> _log;
        private readonly IMediator _mediator;

        public ProductsController(ILogger<ProductsController> log, IMediator mediator)
        {
            _log = log;
            _mediator = mediator;
        }

        [HttpPost]
        public async Task<ActionResult<ProductDto>> CreateProduct([FromBody] ProductDto productDto)
        {
            _log.LogDebug($"REST request to save Product : {productDto}");
            if (productDto.Id != 0 && productDto.Id != null)
                throw new BadRequestAlertException("A new product cannot already have an ID", EntityName, "idexists");
            var product = await _mediator.Send(new ProductCreateCommand { ProductDto = productDto });
            return CreatedAtAction(nameof(GetProduct), new { id = product.Id }, product)
                .WithHeaders(HeaderUtil.CreateEntityCreationAlert(EntityName, product.Id.ToString()));
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateProduct(long? id, [FromBody] ProductDto productDto)
        {
            _log.LogDebug($"REST request to update Product : {productDto}");
            if (productDto.Id == 0) throw new BadRequestAlertException("Invalid Id", EntityName, "idnull");
            if (id != productDto.Id) throw new BadRequestAlertException("Invalid Id", EntityName, "idinvalid");
            var product = await _mediator.Send(new ProductUpdateCommand { ProductDto = productDto });
            return Ok(product)
                .WithHeaders(HeaderUtil.CreateEntityUpdateAlert(EntityName, product.Id.ToString()));
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<ProductDto>>> GetAllProducts(IPageable pageable)
        {
            _log.LogDebug("REST request to get a page of Products");
            var result = await _mediator.Send(new ProductGetAllQuery { Page = pageable });
            return Ok(((IPage<ProductDto>)result).Content).WithHeaders(result.GeneratePaginationHttpHeaders());
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetProduct([FromRoute] long? id)
        {
            _log.LogDebug($"REST request to get Product : {id}");
            var result = await _mediator.Send(new ProductGetQuery { Id = id });
            return ActionResultUtil.WrapOrNotFound(result);
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteProduct([FromRoute] long? id)
        {
            _log.LogDebug($"REST request to delete Product : {id}");
            await _mediator.Send(new ProductDeleteCommand { Id = id });
            return NoContent().WithHeaders(HeaderUtil.CreateEntityDeletionAlert(EntityName, id.ToString()));
        }
    }
}
