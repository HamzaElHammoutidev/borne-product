using BillingApi.Domain.Entities;
using MediatR;
using BillingApi.Dto;

namespace BillingApi.Application.Commands;

public class UserCreateCommand : IRequest<User>
{
    public UserDto UserDto { get; set; }
}
