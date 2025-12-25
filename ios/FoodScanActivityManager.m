#import <React/RCTBridgeModule.h>

@interface RCT_EXTERN_MODULE(FoodScanActivityManager, NSObject)

RCT_EXTERN_METHOD(startActivity:(RCTResponseSenderBlock)callback)
RCT_EXTERN_METHOD(updateActivity:(NSString *)message callback:(RCTResponseSenderBlock)callback)
RCT_EXTERN_METHOD(stopActivity:(RCTResponseSenderBlock)callback)
RCT_EXTERN_METHOD(areActivitiesEnabled:(RCTResponseSenderBlock)callback)

@end

