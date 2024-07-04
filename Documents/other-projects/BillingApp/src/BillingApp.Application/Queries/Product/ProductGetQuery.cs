
using System;
using BillingApp.Domain.Entities;
using BillingApp.Dto;
using MediatR;

namespace BillingApp.Application.Queries;

public class ProductGetQuery : IRequest<ProductDto>
{
    public long? Id { get; set; }
}
