using AutoMapper;
using edt_api.dtos;
using edt_api.models;

namespace edt_api.profiles;

public class PublicationProfile : Profile
{
    public PublicationProfile()
    {
        CreateMap<Publication, PublicationDto>();
        CreateMap<CreatePublicationDto, Publication>();
    }
}
