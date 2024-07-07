using BillingApi.Dto;
using MediatR;

namespace BillingApi.Application.Queries;

public class UserGetQuery : IRequest<UserDto>
{
    public string Login { get; set; }
}
