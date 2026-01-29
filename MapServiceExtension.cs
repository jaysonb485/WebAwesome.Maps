using Microsoft.Extensions.DependencyInjection;
using WebAwesomeBlazor.Mapping.Services;


namespace WebAwesomeBlazor.Mapping
{
    public static class MapServiceExtensions
    {
        public static IServiceCollection AddMapsServices(this IServiceCollection services, string ApiKey)
        {
            //            services.AddTransient<IGeolocationService, GeolocationService>();
            //            services.AddTransient<IGoogleMapService, GoogleMapService>();
            services.AddHttpClient<GooglePlacesWebService>();
            services.AddSingleton(new GoogleMapsSettings(ApiKey));
            //            services.AddTransient<IGooglePlacesService, GooglePlacesService>();
            services.AddTransient<GooglePlacesWebService>();
            return services;
        }
    }
}
