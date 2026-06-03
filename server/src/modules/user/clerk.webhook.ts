import { verifyWebhook } from "@clerk/express/webhooks";
import asyncHandler from "../../utils/async-handler.js";
import { userService } from "./user.service.js";
import { buildUsername } from "./user.utils.js";

export const clerkWebhook = asyncHandler(async (req, res) => {
  let evt;
  try {
    evt = await verifyWebhook(req);
  } catch {
    return res.status(400).json({ message: "Invalid webhook signature" });
  }

  if (evt.type === "user.created" || evt.type === "user.updated") {
    const {
      id,
      email_addresses,
      primary_email_address_id,
      first_name,
      last_name,
      image_url,
      username,
    } = evt.data;
    const email = email_addresses.find((e) => e.id === primary_email_address_id)?.email_address;
    if (!email) return res.sendStatus(200);

    await userService.upsertFromClerk({
      clerkId: id,
      email,
      firstName: first_name ?? "",
      lastName: last_name ?? "",
      username: buildUsername(email, id, username),
      profilePicture: image_url ?? "",
    });
  }

  if (evt.type === "user.deleted" && evt.data.id) {
    await userService.deleteByClerkId(evt.data.id);
  }

  return res.sendStatus(200);
});
