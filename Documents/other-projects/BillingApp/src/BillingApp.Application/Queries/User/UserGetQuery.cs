using BillingApp.Dto;
using MediatR;

namespace BillingApp.Application.Queries;

public class UserGetQuery : IRequest<UserDto>
{
    public string Login { get; set; }
}
