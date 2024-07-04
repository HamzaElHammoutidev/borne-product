using AutoMapper;
using System.Linq;
using BillingApp.Client.Models;
using BillingApp.Dto;
using BillingApp.Dto.Authentication;


namespace BillingApp.Client.AutoMapper
{

    public class AutoMapperProfile : Profile
    {
        public AutoMapperProfile()
        {
            CreateMap<UserDto, UserModel>()
                .ForMember(userModel => userModel.Authorities,
                    opt => opt.MapFrom(userDto => userDto.Roles))
                .ReverseMap()
                .ForPath(userDto => userDto.Roles,
                    opt => opt.MapFrom(userModel => userModel.Authorities));

            CreateMap<ManagedUserDto, UserSaveModel>().ReverseMap();
            CreateMap<LoginDto, LoginModel>().ReverseMap();

            CreateMap<CustomerModel, CustomerDto>().ReverseMap();
            CreateMap<InvoiceModel, InvoiceDto>().ReverseMap();
            CreateMap<PaymentModel, PaymentDto>().ReverseMap();
            CreateMap<ProductModel, ProductDto>().ReverseMap();
            // jhipster-needle-add-dto-model-mapping - JHipster will add dto to model and model to dto mapping
        }
    }
}
